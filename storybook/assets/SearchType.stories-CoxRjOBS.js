import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-qNBXTBGT.js";import{M as j}from"./MenuBook-DSxdZS2h.js";import{S as u}from"./SearchType-C_ES50o4.js";import{s as g,M as P}from"./api-DUltgWqP.js";import{S as R}from"./SearchContext-C-1KfXbm.js";import{S as m}from"./Grid-DHMpcnI4.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-BK8wLetm.js";import"./useAsync-Cldem7ib.js";import"./useMountedState-DMuEexzy.js";import"./translation-DNKl4qXS.js";import"./Box-e0KGXT90.js";import"./styled-DmSSXiWO.js";import"./AccordionDetails-B_PeDy0A.js";import"./index-B9sM2jn7.js";import"./Collapse-E5DAkC4Q.js";import"./List-Bw4DSo0K.js";import"./ListContext-Dhvog3c0.js";import"./Separator-zywwW0oU.js";import"./Separator-D7KW9mci.js";import"./utils-AVybiMw9.js";import"./useObjectRef-BNmeZnT9.js";import"./filterDOMProps-BShFhimH.js";import"./openLink-BtHwOCBM.js";import"./CollectionBuilder-DwH_6c5m.js";import"./Hidden-BKAu-Ii0.js";import"./ListItem-DTw9nVOc.js";import"./ListItemIcon-CvO1--8_.js";import"./ListItemText-x9Wyb3TU.js";import"./makeStyles-NDekU5L0.js";import"./Tabs-DUldWnpg.js";import"./KeyboardArrowRight-BlM-0QGn.js";import"./FormLabel-ULDeLlBY.js";import"./formControlState-dP91bqoX.js";import"./InputLabel-CA-5BrUe.js";import"./Select-BugvtNyu.js";import"./Popover-CgRx2uJK.js";import"./Modal-CUCkmd34.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CIl5tRzv.js";import"./MenuItem-DGKb9QS9.js";import"./Checkbox-DCW0h-9v.js";import"./SwitchBase-C4e-z-wk.js";import"./Chip-JjOjoXHs.js";import"./useAnalytics-CxdnFujr.js";import"./lodash-DzIz3-I-.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
