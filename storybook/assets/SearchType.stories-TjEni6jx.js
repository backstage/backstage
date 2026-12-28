import{aK as h,aL as y,aM as T,aN as x,Y as S,j as e,P as _,Z as V}from"./iframe-Cwfxd84X.js";import{M as j}from"./MenuBook-BCmI33-O.js";import{S as u}from"./SearchType-CmQqkiyG.js";import{s as g,M as P}from"./api-C03IgTlk.js";import{S as R}from"./SearchContext-i0S9wL9J.js";import{S as m}from"./Grid-Tal3aHRY.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-Syd5RNAY.js";import"./useAsync-CisKE66v.js";import"./useMountedState-f56gc2L3.js";import"./translation-B3g67Wy6.js";import"./Box-B4DgKTqG.js";import"./styled-Ddr5tRTd.js";import"./AccordionDetails-CutM3I21.js";import"./index-B9sM2jn7.js";import"./Collapse-BZcZ0yi1.js";import"./List-BN9zBdpb.js";import"./ListContext-CrAEKFTD.js";import"./Separator-QIPXUYUa.js";import"./Separator-Bwr_A25U.js";import"./utils--IbwqUh5.js";import"./useObjectRef-wLxJ2QXz.js";import"./filterDOMProps-SqVBlljH.js";import"./openLink-obHgafK9.js";import"./CollectionBuilder-FQYItfpx.js";import"./Hidden-iRYWaPAD.js";import"./ListItem-B6mz3t8F.js";import"./ListItemIcon-CxyXlOPC.js";import"./ListItemText-DYwcmzhk.js";import"./makeStyles-heFLZb9Z.js";import"./Tabs-C4LRCl3P.js";import"./KeyboardArrowRight-CPgONzcw.js";import"./FormLabel-C7CMsPsa.js";import"./formControlState-CIOTgurW.js";import"./InputLabel-CQ8xYtR6.js";import"./Select-DN9bA52o.js";import"./Popover-D8DDhNn4.js";import"./Modal-DFze_-5M.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-Ds_MySAQ.js";import"./MenuItem-jA7CF8Eq.js";import"./Checkbox-QRY7MEsB.js";import"./SwitchBase-CRT_hyPQ.js";import"./Chip-DC3tq4L_.js";import"./useAnalytics-CD6d48-M.js";import"./lodash-Bi5wsHix.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
