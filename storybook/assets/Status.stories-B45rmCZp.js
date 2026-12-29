import{r as i,aX as v,j as t,p as h}from"./iframe-DFggDLQ0.js";import{F as d}from"./Flex-oj2sYMS3.js";import{N as _,u as N,P as j,R as w,y as I,V as F}from"./index-B0fvM41_.js";import{c as R}from"./createClassName-SBKHy5JQ.js";import{B as z}from"./BUIProvider-ECuJ9-5B.js";import"./preload-helper-PPVm8Dsz.js";const B={classNames:{root:"bui-Status",icon:"bui-StatusIcon"}},E="_spin_tizhs_1",D={"bui-Status":"_bui-Status_tizhs_20","bui-StatusIcon":"_bui-StatusIcon_tizhs_27",spin:E},m=R(B.classNames,D),O={success:F,warning:I,danger:w,pending:j,running:N,aborted:_};function u(e){return Array.isArray(e)?e.every(u):i.isValidElement(e)&&e.type===i.Fragment?u(e.props.children):e==null||typeof e=="boolean"||typeof e=="string"&&!e.trim()}const s=i.forwardRef((e,y)=>{const{children:l,status:o,className:b,...x}=e,{bg:S}=v(),f=O[o],p=u(l);return t.jsxs("span",{ref:y,className:m("root",b),role:p?"img":void 0,"aria-label":p?o:void 0,"data-status":o,"data-on-bg":S,...x,children:[t.jsx(f,{className:m("icon"),"aria-hidden":"true",size:"1em"}),l]})});s.displayName="Status";s.__docgenInfo={description:`An inline status icon with an optional label. Use \`aria-hidden\` when
adjacent text already conveys the same status.

@public`,methods:[],displayName:"Status",props:{status:{required:!0,tsType:{name:"union",raw:"'success' | 'warning' | 'danger' | 'pending' | 'running' | 'aborted'",elements:[{name:"literal",value:"'success'"},{name:"literal",value:"'warning'"},{name:"literal",value:"'danger'"},{name:"literal",value:"'pending'"},{name:"literal",value:"'running'"},{name:"literal",value:"'aborted'"}]},description:"The state represented by the icon."},children:{required:!1,tsType:{name:"ReactReactNode",raw:"React.ReactNode"},description:"Visible label. For an icon alone, provide a localized `aria-label`."}}};const c=h.meta({title:"Backstage UI DevX/Status",component:s,args:{status:"success"},decorators:[e=>t.jsx(z,{children:t.jsx(e,{})})]}),a=c.story({args:{children:"Healthy"}}),g=["success","warning","danger","pending","running","aborted"],n=c.story({render:()=>t.jsx(d,{direction:"column",children:g.map(e=>t.jsx(s,{status:e,children:e},e))})}),r=c.story({render:()=>t.jsx(d,{children:g.map(e=>t.jsx(s,{status:e,"aria-label":e},e))})});a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Healthy'
  }
})`,...a.input.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex direction="column">
      {states.map(status => <Status key={status} status={status}>
          {status}
        </Status>)}
    </Flex>
})`,...n.input.parameters?.docs?.source}}};r.input.parameters={...r.input.parameters,docs:{...r.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex>
      {states.map(status => <Status key={status} status={status} aria-label={status} />)}
    </Flex>
})`,...r.input.parameters?.docs?.source}}};const V=["Default","States","IconOnly"];export{a as Default,r as IconOnly,n as States,V as __namedExportsOrder};
