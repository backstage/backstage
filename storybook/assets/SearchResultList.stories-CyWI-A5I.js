import{j as e,r as o,Y as h}from"./iframe-wOQ48tvl.js";import{s as y,M as S}from"./api-DeahgI6K.js";import{c as L}from"./SearchResult-DTVg1I9T.js";import{S as s}from"./SearchResultList-CWw2Mjcx.js";import{S as q}from"./SearchContext-BrdgQITT.js";import{L as f}from"./ListItemText-B1IIllCc.js";import{H as x}from"./DefaultResultListItem-Bd4CcjZ2.js";import{C as j}from"./icons-CmuyE7hD.js";import{w as P,c as C}from"./appWrappers-CF6AJZZu.js";import{L as w}from"./ListItem-DTp-36bR.js";import{L as A}from"./ListItemIcon-BvCu2eR8.js";import{c as _}from"./Plugin-BGTYtj1t.js";import{S as R}from"./Grid-BJdWZwH0.js";import{L as W}from"./Link-DhqErVGE.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CBz6ZGmL.js";import"./useAsync-DgF2PmQD.js";import"./useMountedState-Dy6GbmhR.js";import"./lodash-CYjOpXtz.js";import"./useElementFilter-BhHIxXen.js";import"./componentData-BcWl7vBh.js";import"./List-CwcmxN3u.js";import"./ListContext-CLpcAUcu.js";import"./translation-D_59zYGQ.js";import"./EmptyState-M9K65kcC.js";import"./makeStyles-B7eErhJf.js";import"./Progress-BDbPtC2Z.js";import"./LinearProgress-BIYFlv7B.js";import"./Box-CVdVL-Lf.js";import"./styled-3QvkomJy.js";import"./ResponseErrorPanel-DKGqbvK3.js";import"./ErrorPanel-B3VcVNFH.js";import"./WarningPanel-BVcm_EPT.js";import"./ExpandMore-0pBhHBJK.js";import"./AccordionDetails-DgWS6yew.js";import"./index-B9sM2jn7.js";import"./Collapse-DkHbvBvF.js";import"./MarkdownContent-od6q-CcZ.js";import"./CopyTextButton-BAZlduck.js";import"./useCopyToClipboard-ds-jgxvy.js";import"./Tooltip-DAeyAHxy.js";import"./useObjectRef-CBLoYG0b.js";import"./useOverlayTriggerState-DnHcqmJI.js";import"./utils-BMN5EPJK.js";import"./filterDOMProps-4WW7YgQ9.js";import"./openLink-BAlh8m2g.js";import"./number-CKjuzDMG.js";import"./I18nProvider-BWhHJcWj.js";import"./useFocusRing-ChoIdzON.js";import"./useControlledState-BrL7wu9M.js";import"./useTooltipTriggerState-Cwx-M42A.js";import"./animation-DJAkQpUR.js";import"./useHover-BAVrh_8W.js";import"./ButtonIcon-Rur7XhM3.js";import"./Button-CI5UUkhm.js";import"./Label-B5X2HxGe.js";import"./Hidden-vcBl7Guh.js";import"./useLabel-DT77pOmr.js";import"./useLabels-CqLv0P9p.js";import"./useButton-2sdE1FS7.js";import"./usePress-B1A3Gsr7.js";import"./textSelection-BSB1lUtl.js";import"./getMetaValue-BIdg-ha7.js";import"./index-D9pkheSS.js";import"./Divider-B8Xq7lQ1.js";import"./CodeSnippet-B5EEVW6m.js";import"./useApp-BOCE9ydC.js";import"./index-BQPcki5D.js";import"./WebStorage-D3l9sPL9.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-C1NJvvu8.js";import"./useIsomorphicLayoutEffect-DdgkroGM.js";import"./BUIProvider-DMpK2Npp.js";import"./useRouteRef-Dwsnzj-G.js";import"./index-oMz7W1BC.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const ot=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,ot as __namedExportsOrder,st as default};
