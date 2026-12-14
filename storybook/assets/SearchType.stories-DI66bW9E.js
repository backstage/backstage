import{aJ as h,aK as y,aL as T,aM as x,aC as S,j as e,P as _,X as V}from"./iframe-D67aw3Li.js";import{M as j}from"./MenuBook-DQZjA8SZ.js";import{S as u}from"./SearchType-B-wpdoH2.js";import{s as g,M as P}from"./api-BziE0AbR.js";import{S as R}from"./SearchContext-Bx8PAmvs.js";import{S as m}from"./Grid-hHCin1Bi.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-Cx2klFiA.js";import"./useAsync-TJfTvce9.js";import"./useMountedState-Cuu9MA2f.js";import"./translation-Cck91y1a.js";import"./Box-Dfcnqe3A.js";import"./styled-DMQ-XtRI.js";import"./AccordionDetails-klz8Z1WS.js";import"./index-B9sM2jn7.js";import"./Collapse-iCLwEZZG.js";import"./List-B5D3lpjQ.js";import"./ListContext-DPKYQhNC.js";import"./Divider-BpffCLlN.js";import"./ListItem-DF9MjJ6l.js";import"./ListItemIcon-DXyR_als.js";import"./ListItemText-xKQQ3MD0.js";import"./makeStyles-D2lcYxEk.js";import"./Tabs-B7-fq6IV.js";import"./KeyboardArrowRight-Ch9DIhLw.js";import"./FormLabel-Bwmr910I.js";import"./formControlState-tMFhH0xk.js";import"./InputLabel-U_x0MPsU.js";import"./Select-DPzJbtj4.js";import"./Popover-DktkEsRt.js";import"./Modal-CqM-qHhu.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CAKjIL78.js";import"./MenuItem-BDNf5LCr.js";import"./Checkbox-DOIaDgc3.js";import"./SwitchBase-DTilqDAT.js";import"./Chip-SRIIyAZi.js";import"./useAnalytics-vSj24vIb.js";import"./lodash-BvWCsFeg.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var c=n(T()),l=r(x()),p=(0,l.default)(c.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=p,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var c=n(T()),l=r(x()),p=(0,l.default)(c.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=p,o}var A=M();const b=S(A),Te={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
}`,...s.parameters?.docs?.source}}};const xe=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,xe as __namedExportsOrder,Te as default};
