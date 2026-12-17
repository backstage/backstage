import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-BFv1KBRp.js";import{M as j}from"./MenuBook-fujMzdSm.js";import{S as u}from"./SearchType-mcNCBOlp.js";import{s as g,M as P}from"./api-JIxL9MJn.js";import{S as R}from"./SearchContext-B_aYWjis.js";import{S as m}from"./Grid-DEav0Irs.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-yGJQdp56.js";import"./useAsync-DcHawKR-.js";import"./useMountedState-CqY_z4Ry.js";import"./translation-B-L7c26U.js";import"./Box-1F2-PrOu.js";import"./styled-B9BZWCfL.js";import"./AccordionDetails-yo8upIkX.js";import"./index-B9sM2jn7.js";import"./Collapse-8MvL4Nsc.js";import"./List-BT6fCg45.js";import"./ListContext-gOWPC7xb.js";import"./Separator-Bd_tiDzq.js";import"./Separator-Ca1UvbFG.js";import"./utils-BeXR6yW7.js";import"./useObjectRef-CwKriYXh.js";import"./filterDOMProps-CpvZMjAh.js";import"./openLink-J4TW872W.js";import"./CollectionBuilder-DjvLRScM.js";import"./Hidden-BXeSsnUB.js";import"./ListItem-BAqsZ4EW.js";import"./ListItemIcon-DoX0rGA2.js";import"./ListItemText-BO6chfkQ.js";import"./makeStyles-CPVujuya.js";import"./Tabs-DNBHj5ZP.js";import"./KeyboardArrowRight-BqNkQ-LU.js";import"./FormLabel-BiR8aRip.js";import"./formControlState-DUF7TOYa.js";import"./InputLabel-BBnyQ1tg.js";import"./Select-DSX_En-i.js";import"./Popover-BqT715DQ.js";import"./Modal-O7HR-lro.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-51fGi6gP.js";import"./MenuItem-y5MEV9L9.js";import"./Checkbox-Ba9kRdrK.js";import"./SwitchBase-Ec3ktH3x.js";import"./Chip-DL3khXuv.js";import"./useAnalytics-DrKQtBJH.js";import"./lodash-gKJT__ud.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const Re=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Re as __namedExportsOrder,Pe as default};
