import{aK as h,aL as y,aM as T,aN as x,Y as S,j as e,P as _,Z as V}from"./iframe-szdneZM6.js";import{M as j}from"./MenuBook-C8tEnI0G.js";import{S as u}from"./SearchType-CslFApfZ.js";import{s as g,M as P}from"./api-BTUWYDlX.js";import{S as R}from"./SearchContext-ZftTtnF1.js";import{S as m}from"./Grid-SiCYL2Wo.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-wrvE1KXD.js";import"./useAsync-vO6_O7KV.js";import"./useMountedState-D-MrosUB.js";import"./translation-SxzwKbPH.js";import"./Box-D4YQiuBY.js";import"./styled-DJRbxj96.js";import"./AccordionDetails-W2kKDiMg.js";import"./index-B9sM2jn7.js";import"./Collapse-CLtQbJnU.js";import"./List-C3w9skM3.js";import"./ListContext-BDK0epAV.js";import"./Separator-DCD5Fz3d.js";import"./Separator-BfLeDXV1.js";import"./utils-C4RF0IDF.js";import"./useObjectRef-DE3N0whz.js";import"./filterDOMProps-BJlnOkd3.js";import"./openLink-B_YCBKfk.js";import"./CollectionBuilder-Cy6sP_kw.js";import"./Hidden-DFwQ9UX0.js";import"./ListItem-DPFos1Ld.js";import"./ListItemIcon-zcD3FG83.js";import"./ListItemText-B-5K7pz2.js";import"./makeStyles-SgP2m-mJ.js";import"./Tabs-CucRk82g.js";import"./KeyboardArrowRight-DFa8ozRC.js";import"./FormLabel-c66Nbzar.js";import"./formControlState-CmDcM8Jf.js";import"./InputLabel-Y75vp2IG.js";import"./Select-TtKx-Tfo.js";import"./Popover-DU4ztPpu.js";import"./Modal-Cx2oDEd0.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CKfBM1rp.js";import"./MenuItem-C-tebfXN.js";import"./Checkbox-BfTD6col.js";import"./SwitchBase-DJCNAhmD.js";import"./Chip-FhtxN_Ys.js";import"./useAnalytics-BqPgCJIU.js";import"./lodash-DRPFCqf6.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
